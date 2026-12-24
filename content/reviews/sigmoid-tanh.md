---
page: sigmoid-tanh
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "Think of a dimmer that only responds in the middle" | The checklist (docs/checklist.md, Plain-words) asks every page to say where its analogy breaks, and this page does not. One real limit: a unit's input is set by its weights and by each example, so a unit can be saturated for one input and in its steep middle for another, and moving the weights moves the "knob" for all inputs at once. A dimmer has one knob position. | Fixed: added a where-the-analogy-breaks sentence (a unit's position is set by every input through its weights). |
| 2 | imprecise | "tanh is the sigmoid stretched to run from −1 to 1" (caption) | tanh(x) = 2σ(2x) − 1 is stretched vertically and also squeezed horizontally by a factor of 2. Read alone, the caption suggests a vertical rescaling only, which would give a peak slope of 0.5, not 1. The Eq's read-aloud line says this correctly ("twice as steep"). | Fixed: caption now says twice as steep and stretched to (−1, 1). |
| 3 | nit | "deep sigmoid networks of five layers never escaped it" | Glorot and Bengio's "depth five" means five hidden layers. "Five layers" could be read as counting the output layer. | Fixed as suggested. |
| 4 | nit | "Goodfellow et al. now discourage sigmoidal hidden units" | The book limits this to feedforward networks ("as hidden units in feedforward networks is now discouraged"). Recurrent networks still use them as gates, which the next bullet says. | Fixed: "in feedforward networks" added. |

Sources opened: glorot-bengio-2010: PMLR abstract page and PDF; checked that the top hidden layer saturates at 0 (the lower value), that the cause given is the sigmoid's non-zero mean, that units leave saturation slowly, and that "the depth-five model never escaped" (five hidden layers; with four hidden layers the top layer desaturated around epoch 100). goodfellow-2016: chapter 6 HTML; checked that most networks used sigmoid or tanh before ReLU, that sigmoidal hidden units "in feedforward networks" are now discouraged, and that tanh typically does better because it resembles the identity near 0, which makes training easier.

Checks run: Python block with `python3 -I` from /tmp: True; 0.25 1.0; 0.982 0.0177 0.00134; 9.54e-07; 1 0.0 / 3 0.23 / 10 0.72, all matching the comments and the prose (0.982, 0.0177, 0.00134, 9.5e-7, "essentially none / about a quarter / about three quarters"). I checked analytically that the slope falls below 0.025 for |z| > 3.64, which gives P = 0.0003, 0.225 and 0.716 for spreads 1, 3 and 10. The SigmoidTanhSlopes fig-note in dist/ reads 0.25, 1, 0.0177 and 0.00134, which matches the code. Eq symbols σ(·) and tanh(·) are in notation.yaml and keep their arguments (rule 5). The Check-yourself arithmetic is correct: 0.999 × 0.001 ≈ 0.001, which is 0.4% of 0.25, and the peak slope is 4 × 0.25 = 1.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
