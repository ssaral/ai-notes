---
page: self-supervised-learning
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: evolving
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "BERT to fill in masked tokens (Devlin et al., 2019)" | Devlin et al. pretrain BERT on two tasks: the masked LM and next sentence prediction (half the pairs real, half random). Both are self-supervised; naming only one describes BERT's training incompletely. | Fixed: next sentence prediction added. |
| 2 | nit | "a sequence of $T$ tokens gives $T$ predictions in one pass" | The Eq sums from t = 1, so x_1 is predicted from an empty context; the worked example, figure and code count n − 1 examples. The Check-yourself answer reconciles the two (start token), but the decoded-equation paragraph does not. | Fixed: the T − 1 case is stated in the decoded-equation paragraph. |

Sources opened: radford-2019: GPT-2 PDF (language modelling as a product of conditionals, each symbol predicted from the ones before; WebText scraped from Reddit outbound links); supports the GPT-2 sentence. devlin-2019-bert: arXiv abstract (no objectives) and PDF (pre-training uses a masked LM, 15% of WordPiece tokens, and next sentence prediction). chen-2020-simclr: arXiv abstract and PDF (two augmentations of one image form a positive pair; the other 2(N−1) augmented examples in the minibatch are negatives); supports the contrastive sentence. goodfellow-2016: cited but no specific claim on the page is attributed to it.

Checks run: Python block with `python3 -I` from /tmp: output matches the comments line for line (5 pairs, masked sentence, 1200 1199); prose numbers (5 examples, 1,199) match. SelfSupervisedPairs.astro: builds 5 prefix→next-word pairs from the six words and masks positions 1 and 4 (cat, the), as the caption says. Eq terms P(·) and x (x_t as the token at position t) registered with compatible meanings; L and T as registered. Check-yourself answers correct. No quotation of 15+ words. "Where the analogy breaks" present and names a real limit.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
