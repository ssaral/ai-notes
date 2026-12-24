---
page: relu
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "its weights get no gradient and never change again" | Zero gradient from the loss is correct. "Never change again" holds only for plain SGD with no weight decay and no leftover momentum: weight decay keeps shrinking the weights, and momentum or Adam keep moving them for a while. A dead unit in a hidden layer can also come back to life when the layers below it change its inputs. The page's own demo uses fixed data, which is the special case where it cannot revive. | Fixed: now "no gradient from the loss, can stay silent for good", with weight decay, momentum and revival through lower layers noted. |
| 2 | imprecise | "ReLU is a one-way valve: positive signal flows through untouched" | The checklist asks every Plain-words section to say where its analogy breaks, and this page does not. One real limit: a valve passes or blocks the same flow every time, but whether a unit is open depends on each input through the learned weights, and a closed unit also blocks the gradient on the way back (the dead-unit risk). | Fixed: added a where-the-analogy-breaks sentence. |
| 3 | nit | "Shifted and scaled bumps like this one can be added to draw any curve" | The caption and the intuition ("enough segments can trace any curve") overstate. Sums of bumps approximate continuous curves on a bounded interval; they do not draw any curve exactly. | Fixed as suggested. |
| 4 | nit | "Three ReLU units with different biases and output weights" | Two of the three units have the same output weight (+1). Only the middle one differs (−2). | Fixed: caption gives output weights 1, −2 and 1. |
| 5 | nit | "For the second, the gradient at its output, unchanged" | The question asks what reaches "the layer below". The slope of 1 passes the output gradient unchanged to the unit's weighted sum; the layer below then receives it multiplied by the unit's incoming weights. | Fixed as suggested. |
| 6 | nit | "used rectified units to learn better features in restricted Boltzmann machines" | The paper used noisy rectified linear units (max(0, x + noise)). Their gain was clear on NORB, but the authors called the LFW difference inconclusive. | Fixed: "noisy rectified units", NORB named. |
| 7 | nit | "the default recommendation for hidden units since (Goodfellow et al., 2016)" | Goodfellow et al. call ReLU the default or an excellent default choice, but give no start date, so "since [2012]" is not from the cited source. | Fixed: "Goodfellow et al. (2016) make it the default recommendation". |

Sources opened: nair-hinton-2010: PDF; checked that they used noisy rectified linear units in RBMs, that the features were better on NORB (16.5% against 18.7% test error), and that on LFW the authors called the difference inconclusive. krizhevsky-2012: NeurIPS abstract page and PDF; checked that ReLU follows every convolutional and fully connected layer, the Fig. 1 caption (a four-layer CNN reaches 25% CIFAR-10 training error six times faster than with tanh), and the ILSVRC-2012 result (15.3% against 26.2% top-5). goodfellow-2016: chapter 6 HTML; checked that ReLU is an excellent default for hidden units and that leaky ReLU fixes the slope at about 0.01. he-2015-delving: abstract and PDF; checked that PReLU's slope a_i is learned by backpropagation together with the other layers, and that leaky ReLU uses 0.01. montufar-2014: abstract and PDF; checked that the number of linear regions "grows exponentially in L" (Theorem 4, Corollary 5).

Checks run: Python block with `python3 -I` from /tmp: 0.5; 6; 6; True 0.0, all matching the comments and the prose ("the 6 units whose kinks fall in the window give exactly 6 kinks"; "measures 0.5"). HingeSum fig-note in dist/: 0, 1, 0 at x = −2, 0, 2, which matches the worked example (1 − 0 + 0 = 1; 3 − 4 + 1 = 0). The Eq symbol ReLU(·) is in notation.yaml. Both Check-yourself answers are arithmetically correct (5 kinks give 6 pieces).

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
