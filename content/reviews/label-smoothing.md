---
page: label-smoothing
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "{ tex: \"q'_k\", symbol: 'P(·)'" (equation legend) | The coloured term is displayed as q′_k but registered as P(·), which notation.yaml defines as "a probability; P(a \| b) is the probability of a given b" (introduced in language-modeling). q′ is a target distribution, not the model's probability, and the build accepts it only because P(·) exists. The symbol shown does not match its registry entry. | New notation entry q′ (the smoothed target distribution); the term now uses it. |
| 2 | nit | "erases the information about which wrong classes are similar" | Müller et al. say smoothing "results in loss of information in the logits" about resemblances between classes. "Erases" is stronger than the source. | Now "loses much of the information about which wrong classes are similar". |
| 3 | nit | "it remains common in classification and translation" | No source supports this claim about current practice. It is plausible, but it is the only claim in the section without support. | The unsourced clause about current practice is removed. |

Sources opened: szegedy-2016: opened the arXiv PDF, Section 7. Confirmed: q'(k) = (1 − ε)δ_{k,y} + ε·u(k) with uniform u = 1/K; the two problems with one-hot targets (possible over-fitting; the largest logit pushed far above the others makes the model too confident and less able to adapt); ε = 0.1 on ImageNet with K = 1000; Section 7 does not mention dropout and describes the method as the marginalized effect of label-dropout. vaswani-2017: opened the arXiv PDF, §5.4. Confirmed: ε_ls = 0.1, which hurts perplexity because the model learns to be more unsure, but improves accuracy and BLEU. muller-2019-label-smoothing: opened the arXiv abstract. Confirmed: improves calibration, which can significantly improve beam search; same-class representations form tight clusters; loss of information in the logits about resemblances between classes; a smoothed teacher makes distillation "much less effective".

Checks run: Ran the Python block with `python3 -I` from /tmp. All four output lines match the comments (target 0.91/0.01; one-hot optimum at the grid edge; smoothed best margin 4.511 with loss 0.5003; loss 1.8000 at margin 20; closed form 4.511 with p = 0.91). I checked 0.5003 independently: it is the entropy of the smoothed target, −0.91 ln 0.91 − 9 · 0.01 ln 0.01. Ran the SmoothedMargin figure through `npx tsx` on src/lib/dynamics.ts (smoothedLoss, smoothedBestMargin): optimum 4.511 with p = 0.910, loss 0.5003 at the optimum and 1.080 at gap 12 against 0.00006 for one-hot, which matches the caption and the rendered fig-note (4.51, 0.91). I verified the closed-form gap and the decomposition into (1 − ε_ls) × the usual loss plus ε_ls × the mean of −log p_k algebraically. Check-yourself 1 (0.84 and 0.04) and 2 are correct. The symbols ε_ls, 𝟙[·] and K match notation.yaml (see finding 1 for q′). No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
