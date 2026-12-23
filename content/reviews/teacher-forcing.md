---
page: teacher-forcing
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "and the whole sequence can be trained at once" | The page presents parallelism over positions as a general benefit of teacher forcing ("Why it exists", the "Fast, stable training" bullet "All positions are trained in parallel", and the first Check-yourself answer). It also says this is how encoder-decoders, i.e. RNNs, were trained. For an RNN, teacher forcing does not parallelize across time: h_t still needs h_{t−1}, so the forward pass is sequential with or without it. The parallelism appears only when teacher forcing is combined with a non-recurrent model (a transformer with a causal mask, or a CNN), which the equation section states correctly. For RNNs the benefit was clean contexts and stable training, not speed. | Parallel training is now attributed to models without recurrence (transformers) in "Why it exists", the bullet and the answer; an RNN still steps through its hidden state but no longer waits for its sampled tokens. |
| 2 | imprecise | "the error rate is 0.070 by token 50 and 0.091" | The prose says it simulates "the figure's toy", but its Monte Carlo numbers differ from the figure, which shows the exact values from freeRunAccuracy: 8.9% at token 100 (exact 0.0892), and an exact expected 6.53 errors per sequence against the prose's 6.49. The differences are sampling noise (about ±0.002 per position at 20,000 runs), but a reader sees 0.091 in the text and 8.9% in the figure note for the same quantity. | The code now also computes the free-running values exactly (0.070, 0.089, 6.53), and the worked example quotes both, noting the differences are sampling noise. |
| 3 | nit | Eq. read: "each true token given the true tokens before it" | The equation conditions only on previous target tokens. The page frames teacher forcing around encoder-decoders, where each term is also conditioned on the source x (as on the seq2seq page). | The read line now adds "(and the source, in an encoder-decoder)". |
| 4 | nit | sources: sutskever-2014 | The page cites Sutskever et al. for "It is how encoder-decoders were trained", but the paper does not explicitly describe feeding the true previous tokens. It states the maximum-likelihood objective, which implies teacher forcing. | Now "Recurrent encoder-decoders were trained by maximum likelihood on reference outputs, which is teacher forcing". |
| 5 | nit | "teacher forcing: error per token" (figure legend) | The flat 2% line is the error rate when the context is the true text, a training-time or gold-context condition. It is not a generation mode one could deploy. The caption explains this, but the legend reads as if "teacher forcing" were an alternative way of generating. | Legend now "context = true text (as in training)". |

Sources opened: bengio-2015-scheduled-sampling: arXiv abstract 1506.03099 opened; checked the training/inference discrepancy, that errors "can accumulate", the scheduled-sampling curriculum, and "significant improvements" on several tasks (full PDF not read; the abstract covers every claim the page makes). sutskever-2014: arXiv PDF opened. The paper trains by maximizing log p(T|S) and decodes with beam search, but does not explicitly describe feeding the true previous tokens (see finding 4).

Checks run: Python block run with `python3 -I` from /tmp. The output matches the comments and the prose (TF 0.019/0.019/0.020, 2.00, 0.131; FR 0.019/0.070/0.091, 6.49, 0.136). Figure ExposureBias.astro uses `freeRunAccuracy(0.02, 5, 100)` from src/lib/dynamics.ts, run with tsx: perToken[0] = 0.020, perToken[49] = 0.0703, perToken[99] = 0.0892, allRight[99] = 0.1326, sum of perToken = 6.53. The rendered fig-note in dist ("rises from 2% to 8.9% by token 100 … 13%") matches the code. The caption (2% clean, five times likelier after a mistake, so 10%) matches e = 0.02 and m = 5 in the code. Eq terms L, T, P(·) and y checked against notation.yaml: consistent. No quotation of 15 or more words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
