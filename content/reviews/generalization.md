---
page: generalization
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "Why can no model in the figure reach a test error below 0.09?" | In the figure, the plotted test error is *below* 0.09 from n = 200 on (0.087, 0.085, 0.085) and sits under the dashed line labelled "noise variance (the floor)"; the rendered fig-note itself shows a negative gap (−0.005). The cause: the figure's test set is one fixed sample of 2,000 noisy points whose own noise MSE is 0.0846, so even the true curve scores 0.085 on it. The Check-yourself answer (and the caption's "the lowest error any model can reach here") is true only of the *expected* test error, and the reader looking at the figure sees it violated. | Fixed: the figure and Minimal code now report the expected test error (squared gap from the noise-free curve, averaged over fresh inputs, plus the noise variance), so it cannot dip below the floor by chance; caption and Check-yourself say "expected", and the answer explains finite-sample wobble. |
| 2 | imprecise | "average loss over all inputs the world might produce" | The Eq's `read` defines the test loss as an average over everything "the world might produce", but the term meaning, the Goodfellow definition (i.i.d., same p_data) and the page's own "Same distribution is the fine print" paragraph all restrict it to the training distribution. As written, the read contradicts that caveat. | Fixed: the read text now says new examples from the same distribution. |
| 3 | imprecise | "Pretraining makes roughly one pass over its data" | Unsourced claim about current practice; neither cited source covers language-model pretraining, and multi-epoch training on parts of the mixture is common. | Fixed: hedged to "often about one pass over most of its data" and linked epochs-and-data-repetition. |
| 4 | nit | "The gap is 29 points" | The Eq defines the gap as test loss minus training loss; the Check-yourself uses accuracy, where the sign flips (train − test). Also, by the project rule, the 29 should be written out as 99 − 70. | Fixed: arithmetic written out (99 − 70 = 29) and the sign convention for accuracy against loss stated. |

Sources opened: goodfellow-2016: ch. 5 HTML (deeplearningbook.org/contents/ml.html), checked definition of generalization ("ability to perform well on previously unobserved inputs"), the two goals (small training error, small train-test gap) mapped to underfitting/overfitting, the i.i.d. assumption (train and test drawn from the same p_data); zhang-2017-rethinking: arXiv abstract, checked CNNs for image classification trained with SGD fit random labels and unstructured random-noise images, effect "qualitatively unaffected by explicit regularization".

Checks run: Python block with `python3 -I` (numpy 2.5.3): output matches every comment and the prose numbers (10: 0.03/0.563; 1000: 0.089/0.091; 0.09). LearningCurve recomputed from src/lib/classic.ts with `npx tsx`: medians train/test 0.030/0.758 (n=10) ... 0.091/0.087 (n=200), 0.088/0.085 (n=500), 0.090/0.085 (n=1000); matches the rendered fig-note in dist/. Also computed the error of the true curve itself on the figure's fixed 2,000-point test set: 0.0846. Notation: L, 𝔼 registered with compatible meanings. Links: all `<C>` ids exist; `requires: supervised-learning` is a real prerequisite. "Where the analogy breaks" present and names a real limit. No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
