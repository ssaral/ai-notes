---
page: train-validation-test-split
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "the winner's curse applies to the field as a whole" | Stated as fact with no source. The best-known direct test points the other way in practice: Recht et al. (2019, abstract) found that the accuracy drops of ImageNet and CIFAR-10 models on new test sets are not caused by adaptivity (test-set reuse) but by harder examples, which is distribution shift. Selection bias from shared benchmarks is real in principle, but the page implies a measured effect. | Fixed: softened to "can apply to the field as a whole". |
| 2 | imprecise | "When $k$ equally good models are compared" | Notation clash (CLAUDE.md rule 5): in notation.yaml, k is "the number of attempts allowed per problem in pass@k or majority voting". Here k is the number of models compared on a validation set. The cross-validation page avoids a similar clash by using n_fold. | Fixed: the Eq uses n_models (registered); k removed from prose and caption. |
| 3 | nit | "whereas a model never trains on the validation set" | This is the usual case, but it is common practice to retrain on train + validation once settings are chosen, and early stopping uses the validation set during training. The analogy-break sentence is fine as a simplification. | Fixed: "never fits its weights to the validation set". |

Sources opened: goodfellow-2016: deeplearningbook.org ch. 5 (ml.html), Sec. 5.3. Checked that test examples must not be used to make choices about the model, including its hyperparameters, and that typically about 80 percent of the training data is used for training and 20 percent for validation. Not cited by the page, but opened to check one claim: Recht et al. 2019 (arXiv 1902.10811) abstract.

Checks run: Python block with `python3 -I`: output identical to the comments (700 150 150 0; for k = 1, 10, 100 and 1000, validation 0.799, 0.842, 0.868 and 0.886 and test 0.8). These match the prose. BestOfK figure via `npx tsx` (bestOfK(ks, 0.8, 200, 10000, 200)): winner's validation score rises from 0.798 to 0.886 while test stays between 0.7998 and 0.8006. This matches the rendered fig-note (0.886, 0.800, 8.6-point gap), the 200-repeat header comment and the caption. Caption colours: validation [1] orange, test [0] blue (correct). Eq: E[max] ≥ max E holds, and the second "=" (true accuracy) holds because all k models are equally good, as the preceding sentence states.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
