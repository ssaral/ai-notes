---
page: training-loop
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "Every model in these notes, from a two-weight regression to" | False, and contradicted by the site's own pages. n-gram-models says "Training is counting. There is no gradient descent". The notes also cover models fitted without this loop: normal-equations (closed-form linear regression), k-means (alternating assignment and update), PCA (eigendecomposition), and BPE/unigram tokenizers (merges and EM). The frontmatter summary repeats the claim ("the loop every model in these notes is trained with"). | Fixed: "Every neural network in these notes", with the classical exceptions named; summary changed to match. |
| 2 | imprecise | "usually a single pass over its data, so \"epochs\"" | A rough statement linked to the wrong page. Pretraining sees large web crawls about once, but high-quality sources are repeated several times. The site's epochs-and-data-repetition page says "about one pass, with exceptions". The sentence links pretraining-run-anatomy rather than that page. | Fixed: "about one pass over most of its data (small, high-quality sources are repeated)", epochs-and-data-repetition linked. |
| 3 | nit | "# 1. forward pass" | The Minimal code numbers its steps 1 to 4 (forward, backward, update, evaluate), but the prose list just above numbers them 1 to 5 starting with "Get a batch". A reader matching code to list gets the wrong step. | Fixed: code comments numbered 1 to 5 to match the list. |
| 4 | nit | "sum(loss_fn(model(X), y).item() for X, y in val_loader) /" | Averaging batch means over `len(val_loader)` gives the true mean loss only if every batch has the same size. With a smaller last batch it is slightly biased. | Fixed: comment notes equal-size batches are assumed. |

Sources opened: pytorch-backward-docs (2.16): checked that backward() "accumulates gradients in the leaves" and that .grad may need zeroing or setting to None; pytorch-module-docs (2.16): checked that eval() affects modules such as Dropout and BatchNorm and is equivalent to train(False); bottou-curtis-nocedal-2018: arXiv abstract and PDF (first 100k characters), Section 4 describes the stochastic direction as an unbiased estimator of ∇F, which supports "unbiased, noisy estimate" (the paper does not state it for mini-batches drawn without replacement in particular); goodfellow-2016: no specific claim on this page depends on it alone, so not checked further.

Checks run: Python block with `python3 -I` from /tmp: output (0 0.775 0.781 0.4075 / 1 0.346 0.39 0.8075 / 10 0.3 0.356 0.84 / 30 0.176 0.204 0.9175 / 390 / 0.693) matches the comments. Prose numbers 0.781, 41%, 0.39, 81%, 0.204, 92%, 13 steps, 390 and ln 2 ≈ 0.693 all match. TrainingLoopCurves figure: ran `moons` and `trainMlp` from src/lib/nnet.ts with `npx tsx`. Results: 390 steps; validation loss 0.681 before training and 0.133 after 30 epochs; accuracy 95.75%. Matches the rendered fig-note (0.68, 0.13, 95.8%) and the caption (16 tanh units, 400 points, batch 32, lr 0.5, held-out 400). Colours RUN_COLORS[0] = #4e79a7 (blue), [1] = #f28e2b (orange), and grey #b9b5ab match the caption. Validation loss falls with small bumps (e.g. 0.142 → 0.164 around epochs 26 to 28), consistent with "both fall together". Check-yourself: 50,000/100 = 500 steps per epoch, ×10 = 5,000 (correct). Equation symbols (g_B, ℓᵢ, θ, η, B) are registered with compatible meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
