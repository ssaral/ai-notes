---
page: bias-variance-tradeoff
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | fig-note: "lowest at degree 3 (0.126), where neither term dominates" | At degree 3 the figure's own numbers are bias² 0.0066 and variance 0.0289: variance is over four times bias² (the Minimal code agrees: 0.007 vs 0.031). The sentence reinforces a common false belief, that the optimum is where bias² and variance balance; the optimum is where their *sum* is smallest, which need not be where they are equal. | Fixed: the fig-note now says the sum is smallest there and variance is already the larger part. |
| 2 | imprecise | "The cross terms vanish because the new noise is independent" | Two cross terms vanish for two reasons: the noise term needs the new noise to be zero-mean *and* independent of the training set; the bias × variance term vanishes because E[ŷ(x) − E ŷ(x)] = 0 at fixed x (bias is a constant there), which has nothing to do with independence. | Fixed: both cross terms explained separately. |
| 3 | nit | caption: "Bias² ... falls with the degree" | Bias² does not fall monotonically: it is flat from degree 1 to 2 (0.2250, 0.2250; the sine is odd about x = 0.5, so even terms add nothing on average) and rises again at degrees 8 and 9 (0.0002, 0.0017) as the average interpolant oscillates between nodes. Invisible at the plot's scale. | Fixed: caption says bias² falls to nearly zero from degree 5. |
| 4 | nit | "models with too little flexibility have high bias" | Geman et al. say "incorrect models" lead to high bias (a misspecified model, not necessarily an inflexible one). Close but not their claim. | Fixed: "incorrect (misspecified) models". |
| 5 | nit | Eq term `f*` | The registry entry this resolves to ("f*, n_hid, ε_apx") is scoped to universal approximation ("the target function to be approximated"). Meaning is compatible, but the registry should say it also names the regression function E[y given x] on the learning-from-data pages. | Fixed: the f* registry entry now also covers the regression function on the learning-from-data pages. |

Sources opened: geman-1992: the DOI (doi.org/10.1162/neco.1992.4.1.1, redirecting to direct.mit.edu) failed to load; opened a full-text copy hosted at ics.uci.edu (smyth/courses/cs274/readings/bias_variance.pdf), checked the introduction ("incorrect models lead to high bias", "truly model-free inference suffers from high variance", prohibitively large training sets needed to reduce variance) and the section 3.1 decomposition (noise + bias² + variance); goodfellow-2016: ch. 5 HTML, checked eq. 5.54 MSE = Bias² + Var for estimators; neal-2018: arXiv abstract, checked "both bias and variance can decrease as the number of parameters grows"; belkin-2019-double-descent: arXiv abstract and PDF, checked that capacity beyond interpolation improves performance.

Checks run: Python block with `python3 -I`: output matches every comment and the prose (degree 1: 0.224/0.016/0.33; 3: 0.007/0.031/0.128; 9: 0.003/0.538/0.631; point check 0.126 vs 0.1264). BiasVarianceCurve recomputed with `npx tsx` (biasVariance(d, 10, 200)): bias² 0.4951, 0.2250, 0.2250, 0.0066, 0.0065, 0.0001, 0.0001, 0.0001, 0.0002, 0.0017; variance 0.0077, 0.0153, 0.0222, 0.0289, 0.0366, 0.0471, 0.0614, 0.0859, 0.1420, 0.5895; minimum expected error 0.1255 at degree 3. Matches the rendered fig-note numbers. Equation checked term by term: correct; f* resolves to the registry entry "f*, n_hid, ε_apx", Var(·) and σ² registered with compatible meanings. Links exist; requires are real prerequisites. "Where the analogy breaks" present and real. No 15+ word quotation.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
