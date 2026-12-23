---
page: focal-loss
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "down-weighting easy ones mainly throws signal away" | No source supports this, and Lin et al. do not test balanced data at all. Later evidence points the other way: Mukhoti et al. (2020) trained with focal loss on a variety of standard vision and NLP datasets and report state-of-the-art calibration without hurting accuracy in almost all cases. Stated as fact, the bullet leaves the reader believing focal loss harms balanced tasks. | Bullet now "Its motivation is extreme imbalance": cross-entropy stays the default on ordinary data, and focal loss has also been used on balanced data for calibration (Mukhoti et al., 2020, added to sources). |
| 2 | imprecise | "The scores should not be read as calibrated probabilities without checking" | "Check before trusting" is sound advice, but the bullet frames focal loss as harmful to calibration. The cited source says nothing about calibration. The one study I opened (Mukhoti et al., 2020) found focal-loss models already well calibrated compared with cross-entropy, because the loss counters overconfidence; the risk, if any, is underconfidence. | Bullet now "It counters overconfidence", citing Mukhoti et al. (better calibration without hurting accuracy in almost all cases) and noting possible underconfidence at large exponents. |
| 3 | imprecise | "leaving badly classified ones (left side) almost as costly as before" | The figure includes γ_f = 5. At p_t = 0.1 its loss is 0.59 of cross-entropy (41% lower), and at p_t = 0.3 it is 0.17 (γ_f = 2: 0.49). "Almost as costly" fits only the far left for small γ_f. Lin's Figure 1 caption makes only the relative claim: γ > 0 reduces the relative loss for well-classified examples. | Caption now "while cutting the loss of badly classified ones (left side) far less". |
| 4 | nit | "an example at p_t = 0.5 loses 4× less" (fig-note) | "Loses 4× less" reads as if the example loses something; the intended meaning is that its loss is 4× smaller. The prose says "costs 4 times less". | Fig-note now "has a loss 4× lower" and so on. |

Sources opened: lin-2017-focal: opened the arXiv PDF. Confirmed: the extreme foreground-background imbalance is the central cause holding back one-stage detectors; with γ = 2 the loss is 100× lower at p_t = 0.9 and 1000× lower at p_t ≈ 0.968; γ = 2 worked best; α = 0.25 works best for γ = 2, applied to class 1 (foreground, "the rare class"); α should be decreased slightly as γ increases; Figure 1 plots γ in [0, 5] and its caption says γ > 0 reduces the relative loss for well-classified examples; RetinaNet matches one-stage speed and surpasses two-stage accuracy; dense detectors enumerate about 100k locations per image. The paper says nothing about balanced data or calibration. Not cited by the page, opened only to check two unsourced bullets: Mukhoti et al. 2020, "Calibrating Deep Neural Networks using Focal Loss" (arXiv 2002.09437, abstract).

Checks run: Ran the Python block with `python3 -I` from /tmp. All five output lines match the comments (ratios 4, 100 and 977; hard share 2.2% and 99.5%), and every number in the prose matches them. Ran the FocalCurves figure through `npx tsx` on src/lib/dynamics.ts (`focal`). The γ values 0, 0.5, 1, 2 and 5 match Lin's Figure 1, and the fig-note ratios are 4, 100 and 977, as rendered in dist. I also computed focal/CE at low p_t: at p_t = 0.1 the ratios are 0.95, 0.90, 0.81 and 0.59 for γ = 0.5, 1, 2 and 5; at p_t = 0.3 they are 0.84, 0.70, 0.49 and 0.17. Check-yourself 1 (0.0001, ten thousand times) is correct. Check-yourself 2 is correct. The symbols p_t and γ_f match notation.yaml. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
