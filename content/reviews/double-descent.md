---
page: double-descent
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "found the same shape ... and even as data grows" | Nakkiran et al. (2019) claim double descent in model size and in epochs, but for the number of samples only *non-monotonicity* ("sample-wise non-monotonicity", Section 7: more data shifts the curve right and can hurt). The site's own reality check words this correctly. | Fixed: model-wise and epoch-wise double descent, and sample-wise non-monotonicity, stated separately. |
| 2 | imprecise | "With 80: 0.283; with 400: 0.117" | In the Minimal code the widest model (400 features, 0.117) is still worse than the narrowest (5 features, 0.067), while the page says the second descent often ends "below the bottom of the U" and the figure shows it doing so. A reader comparing will think the code contradicts the text. | Fixed: added that here the widest model does not beat the best narrow one. |
| 3 | nit | Eq: "\hat{w} = \arg\min_{w} \lVert w \rVert" | The Eq calls the readout weights w, but the Minimal code calls them `a` and uses `w` for the target's direction vector. | Fixed: the code calls the target direction u and the readout w. |

Sources opened: belkin-2019-double-descent: arXiv abstract and PDF, checked the double-descent curve, that past interpolation the risk is typically below the classical sweet spot, and the proposed mechanism (minimum-norm interpolant as inductive bias; SGD from zero reaches the minimum-norm solution when all but the last layer are fixed); nakkiran-2019-deep-double-descent: arXiv abstract and PDF, checked model-wise and epoch-wise double descent, Section 7 "sample-wise non-monotonicity" (more data can hurt), label noise, early-stopping remarks; nakkiran-2020-optimal-regularization: arXiv abstract, checked "optimally tuned ℓ2 regularization can mitigate double descent" in more general models, proof for isotropic linear regression.

Checks run: Python block with `python3 -I`: all seven lines match the comments and the worked example (5: 0.067/0.7; 35: 1.712/29.5; 40: 2.24/29.7; 80: 0.283; 400: 0.117/1.0). DoubleDescentCurve recomputed with `npx tsx` (src/lib/toys.ts doubleDescent, n = 100): plain 0.447, 0.371, 0.296, 0.183, 0.150 (w = 25, best narrow), 0.154, 0.212, 0.507, 1.089, 20.907 (w = 100), 1.315, 0.558, 0.290, 0.169, 0.124, 0.119, 0.112 (w = 2000); tuned ≤ 0.132 from width 25 on. Caption (U, spike at 100, ends below best narrow model, five penalties, blue/orange = RUN_COLORS[0]/[1]) and fig-note match. Equation correct; X_data, y registered and compatible. RealityCheckNote text consistent with the reality-check page. Links and `tension` target exist. "Where the analogy breaks" present and real. No 15+ word quotation.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
