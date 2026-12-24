---
page: basis-functions
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | nit | "Why might ten narrow bumps fit worse than a cubic" | The page, figure and code use nine bumps (ten weights with the intercept). | Fixed: "nine narrow bumps". |
| 2 | nit | "\exp(-(x - c_j)^2 / 2s^2)" | Read literally, "/ 2s^2" divides by 2 and multiplies by s². Also, s is registered as AdaGrad's running sum of squared gradients (rule 5), and c_j is unregistered. | Fixed: the bump is described in words with the figure's exact formula; s and c_j removed. |
| 3 | nit | Eq: "\sum_{j=1}^{m}" and "w_0 is the intercept" | m is registered as the momentum buffer / Adam's first moment; the registry gives the intercept as b, not w_0. Neither is a coloured term, so the build does not catch it. | Fixed: the Eq uses b for the intercept and an open sum over j; m removed. |

Sources opened: goodfellow-2016: ch. 5 HTML (both halves), checked the curse of dimensionality (distinct configurations grow exponentially with the number of variables; O(v^d) regions in Figure 5.9). The section does not itself discuss polynomial or interaction features, but the page only uses it for the general idea.

Checks run: Python block with `python3 -I`: output matches comments and prose (line 2/0.46, cubic 4/0.11, 9 bumps 10/0.22). Extra check of the explanation in prose and Check-yourself: over 2,000 noise draws, noise-free RMS gap is 0.45 (line), 0.071 (cubic), 0.014 (bumps), mean MSE 0.21, 0.018, 0.034; the bumps lose to the cubic in 95% of draws, so their worse score is variance, not bias, as the page says. BasisFits read against the code: nine bumps of width 0.1, 25 evenly spaced points, tiny 1e-6 ridge (noted in the component comment), light-blue weighted bumps and orange fit as captioned; rendered fig-note (max gap 0.37) is computed. Eq: ψ_j(·) and w registered, compatible. Links exist; `requires: linear-regression` is right. "Where the analogy breaks" present and real. No 15+ word quotation.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
