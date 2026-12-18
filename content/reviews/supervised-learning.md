---
page: supervised-learning
kind: concept
reviewed: 2026-12-18
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Three choices define every supervised method" | The cited source limits this recipe to "nearly all deep learning algorithms" and "most machine learning algorithms" (Goodfellow §5.10). It names exceptions: k-nearest neighbours has no real training stage or parameters (§5.7.3), and decision trees need special-case optimizers (§5.10). The page's own code does not use an optimizer either: `np.polyfit` is a direct least-squares solve. | Now "Three choices define most supervised methods, and every one in this track". |
| 2 | nit | "Both errors high: the model family is too simple or" | This reads as the complete list of causes. Both errors are also high when the labels are noisy. In the page's own example the noise has standard deviation 0.25, so no model can get a test mean squared error below about 0.0625. Weak features have the same effect. | Added noisy targets as a cause, with the comparison against the noise level (about 0.06 here). |
| 3 | nit | "A straight line gets a training error of 0.116" | The quantity is never named. The code computes mean squared error. | Now "training mean squared error". |
| 4 | nit | `<Figure caption="Two kinds of supervised learning from the same recipe.` | The Figure has no `kind`, so it falls back to `computed` and the caption says "Computed from the equations on this page." Both panels are fits to random toy data. The linear-regression page shows the same RegressionFit with `kind="synthetic"`. | Figure marked kind="synthetic". |

Sources opened: goodfellow-2016: chapter 5 at deeplearningbook.org/contents/ml.html, both halves. §5.2 gives the i.i.d. assumptions, says the expected test error is at least the expected training error, and estimates generalization error on a test set collected separately. Fig. 5.2 fits linear, quadratic and degree-9 polynomials to show under- and over-fitting. §5.10 describes the recipe (dataset, cost function, optimization procedure, model) as fitting "nearly all deep learning algorithms" and "most machine learning algorithms"; there, linear regression is solved by the normal equations, and decision trees and k-means need special-case optimizers. §5.7.3 says k-nearest neighbours has "not even really a training stage". The page has no other sources.

Checks run: Ran the Python block with `python3 -I` from /tmp. Output `1 0.116 0.296 / 3 0.004 0.081 / 9 0.0 31.499` matches the comments and every number in the worked example (31.499 is the 31.5 in the text). Ran DecisionRegions (blobs, linear, lr 0.5, 500 steps, seed 3) with `tsx` on src/lib/classifier.ts: 96.25% of points correct, so the panel title reads 96%. Recomputed RegressionFit: the fitted line is ŷ = 0.95x + 0.13. Checked the widget hint with the same library at the widget defaults (lr 0.5, seed 3, 3,000 steps). Blobs with a linear model: 96% correct by step 50. Circle with a linear model: stuck at 56% (loss 0.690). Circle with 8 tanh hidden units: 100% by step 200; with 8 ReLU units, 100% by step 50. The hint holds. Checked the Eq terms θ, N, ℓᵢ, ŷ and y against notation.yaml; they are consistent. Checked links: train-validation-test-split, generalization, overfitting-underfitting and self-supervised-learning are stubs whose summaries agree with what the page says; sft is an alias of supervised-fine-tuning. No quotation of 15 or more words from any source.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
