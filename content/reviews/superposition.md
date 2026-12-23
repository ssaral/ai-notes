---
page: superposition
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Each feature's error is weighted by its importance I_i." | The importance symbol I_i is not in content/notation.yaml. There, I is registered as arithmetic intensity (introduced in gpu-memory-and-bandwidth). CLAUDE.md requires every symbol to come from the registry, so the page reuses a taken symbol for a different meaning. | Importance is now ι_i, registered in notation.yaml (Elhage et al. write I_i; I is arithmetic intensity) and added as a term. |
| 2 | imprecise | "Step to 30%: more features appear at angles." | At 30%, the widget's trained model (the same trainer as the figure) keeps 4 features as two antipodal pairs: features 1 and 3 at about 180°, features 2 and 5 at about 180°. They are not spread "at angles". The widget note's "interfere slightly" also misses that antipodal features interfere only negatively, which the ReLU and bias clip. Elhage et al. name this configuration (antipodal pairs). | Now "four features fit, as two pairs pointing in opposite directions"; the widget note explains opposite features interfere only negatively. |
| 3 | nit | "with a phase change between storing a feature and not storing it" | The source describes three outcomes (not learned, learned in superposition, given a dedicated dimension) with sharp transitions between them. Phase changes also separate superposed from dedicated, not only stored from not stored. | Now "sharp phase changes between dropping a feature, superposing it and giving it its own dimension". |
| 4 | nit | "a 4,096-wide residual stream versus the vast number" | The width is unattributed, so the reader cannot tell which model it refers to. | Now "a 7B-class model's 4,096-wide residual stream". |
| 5 | nit | "x_i ≠ 0 with probability p_on" | This matches the source's 1 − S. But the page never says that active features are drawn uniformly from [0, 1], which the toy setup (and the code) depends on. | The read line adds that an active feature is drawn uniformly from [0, 1]. |

Sources opened: elhage-2022-superposition: arXiv abstract and full transformer-circuits page. Checked h = Wx and x′ = ReLU(Wᵀh + b), the importance-weighted loss, features zero with probability S and otherwise uniform on [0,1], that a linear model learns the top-m features "analogous to ... principal components", the polytopes (antipodal pairs, triangles, tetrahedra, pentagons, square antiprisms), the sharp transitions between not learned / superposed / dedicated, and adversarial vulnerability rising more than 3× as superposition forms, with the authors' hedging. bricken-2023-monosemanticity: full page. Checked "features are substantially more interpretable than neurons".

Checks run: Ran the Python block with python3 -I from /tmp. It prints norms [1, 1, .04, .02, .01] → 2; [1.02, 1.04, .01, .97, 1.0] → 4; [1.12, 1.17, 1.13, 1.17, 1.15] → 5, which matches the comments and the worked example. Seeds 0 to 3 give 2/4/5 every time. Reproduced the SuperpositionPlanes figure with npx tsx using trainSuperposition (steps 2500, batch 128, seed 3). At p_on = 1, features 1 and 2 are kept at 90.5° and the rest have norms ≤ 0.05. At 0.3, 4 features are kept (features 1 and 3 at about 180°, features 2 and 5 at about 180°). At 0.03, all 5 are kept with neighbouring gaps of 68° to 76°. The caption's "two most important at right angles" and "about 72° apart" match. Checked the SuperpositionToy widget (same trainer and settings; levels 1, 0.3, 0.1, 0.03) against its tryThis. Checked the Eq symbols against notation.yaml.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
