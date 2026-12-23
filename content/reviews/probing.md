---
page: probing
kind: concept
reviewed: 2026-12-23
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "A wide nonlinear probe scores higher on both, 0.962 and 0.909" | In the code, the "wide" probe's hidden layer `W1` is a fixed random ReLU projection, and only the readout is trained. It is a random-features model, not the trained MLP probes that Hewitt and Liang compare (MLP-1, MLP-2). The text says "a wide nonlinear probe" with no hint of this. The follow-on "most of its extra accuracy is memorization" is an inference that the two numbers do not establish. They show that the probe's capacity to memorize word types rose more (+0.199 on control) than its task accuracy did (+0.097). They do not show where the task gain came from. | Now "a probe with 512 fixed random ReLU features (only its readout is trained)"; the conclusion now says its gains also appear on the control task, which it can only fit by memorizing. |
| 2 | nit | "Hewitt and Liang found dropout ... does not make MLP probes more selective" | This is correct, but the paper also reports what does work: limiting the hidden size (its most effective method), fewer training examples, and weight decay. A reader told only what fails is left with "prefer simple probes" as the only remedy. | Now adds "while limiting the hidden size or the training data does". |
| 3 | nit | "found an emergent nonlinear representation of the board state" | This is correct for the source. Without the contrast, though, a reader cannot see why "nonlinear" matters on a page whose equation is a linear probe. In Li et al.'s probing section, linear probes never got below about 20% error. Two-layer MLP probes reached about 2% error (synthetic-data model, layers 6 to 7). | Now adds "(linear probes did poorly; two-layer MLP probes succeeded)". |

Sources opened: alain-bengio-2016: arXiv abstract. Checked linear classifiers "trained entirely independently of the model itself", separability increasing monotonically with depth, and Inception v3 and ResNet-50 as the models. hewitt-liang-2019: arXiv abstract and PDF. Checked control tasks that associate word types with random outputs, selectivity defined as linguistic minus control accuracy, linear and bilinear probes as the most selective, dropout "ineffective for improving selectivity of MLPs", and that hidden-size limits, fewer examples and weight decay do help. li-2023-othello: arXiv abstract and PDF (probing section). Checked the GPT trained to predict legal Othello moves, the "emergent nonlinear internal representation of the board state", and interventions that control the output.

Checks run: Ran the Python block with python3 -I from /tmp. It prints linear 0.865 0.71 0.155 and wide 0.962 0.909 0.053, which matches the code comments and the worked example exactly. Read the code path for the "wide" probe. Checked the Eq symbols against notation.yaml: σ(·) with its argument, w, h_ℓ and b all exist and fit. Read src/components/figures/ProbeSetup.astro against its caption. logistic-regression, residual-stream and mechanistic-interpretability exist.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
