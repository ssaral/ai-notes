---
page: dot-product
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | Caption "That is why a large cosine between two embeddings is meaningful"; answer "Far above chance" | The baseline of about 0.03 holds for directions drawn at random and isotropically. Learned embedding spaces are not isotropic: Ethayarajh (2019) finds contextual representations anisotropic in every layer of ELMo, BERT and GPT-2, so the typical cosine between unrelated items in a real model can be far above 1/√d. The answer's last sentence hedges, but the caption and the answer's opening teach the reader that 0.3 in 1,024 dimensions is a strong match. That is the false belief the hedge is meant to prevent. | Caption and answer rewritten: a cosine far above 1/√d is rare for random directions, but learned embeddings are not spread evenly, so judge against that model's typical values. |
| 2 | imprecise | "divided by $\sqrt{d_k}$ precisely because their spread grows like" | Vaswani et al. present this as a suspicion ("We suspect…"). The stated reason for the division is that large scores push the softmax into regions with very small gradients, not the growth in spread itself. Footnote 4 derives the variance d_k only under independent, mean-0, unit-variance components. | Now "because their spread grows like the square root of the width, which Vaswani et al. (2017) suspected would push the softmax into regions with tiny gradients". |
| 3 | imprecise | "For random vectors whose entries have variance 1" | The √d growth needs entries that are independent with mean 0, as in Vaswani's footnote 4 and the code's standard normals. With a nonzero mean, the dot product grows like d, not √d. | Now "random vectors with independent, zero-mean entries of variance 1". |
| 4 | nit | "It is the cheapest possible comparison between two vectors" | Overstated. Comparing a single coordinate, or Hamming distance on binary codes, is cheaper. The dot product is cheap and is the comparison matrix hardware is built for. | Now "one of the cheapest comparisons". |
| 5 | nit | "Embedding models are compared by cosine similarity" | It is the embeddings that are compared, not the models. | Now "Embeddings are compared by cosine similarity". |

Sources opened: goodfellow-2016: chapter 2 (HTML) opened; §2.5 eq. 2.34 gives xᵀy = ‖x‖₂‖y‖₂ cos θ, so the attribution of the two forms holds. vaswani-2017: arXiv PDF opened; §3.2.1 defines d_k as the dimension of queries and keys and gives Attention = softmax(QKᵀ/√d_k)V. The authors write "We suspect" that large d_k makes the dot products large and pushes the softmax into small-gradient regions. Footnote 4 assumes independent components with mean 0 and variance 1, which gives variance d_k. mml-book-2020: PDF opened in parts; §3.4 eq. 3.25 gives cos ω = ⟨x,y⟩/(‖x‖‖y‖), and Def. 3.7 defines orthogonal as an inner product of 0. Not a page source, opened as evidence for finding 1: Ethayarajh (2019), arXiv 1909.00512 (abstract only), which says contextual representations are not isotropic in any layer of ELMo, BERT or GPT-2.

Checks run: Python block run with `python3 -I`: outputs match the comments exactly (u·v = 4, |v| = 2.236, cos 0.596, 53.4°; std of q·k 3.94 / 15.82 / 65.24 and cosine std 0.247 / 0.062 / 0.016). RandomDotProducts: ran `unitDotStd` from src/lib/mathkit.ts with npx tsx for d = 2…1024. The results are 0.7118, 0.4995, 0.3530, 0.2506, 0.1779, 0.1247, 0.0884, 0.0626, 0.0438, 0.0311, within 1% of 1/√d, which matches "falls like 1/√d". The rendered note in dist reads "0.71 … 0.031", matching the Check-yourself's "about 0.03". trials = 4000 matches "4,000 random pairs". The figure measures the RMS of the cosine, labelled "typical", which is acceptable. Eq terms: u_vec, v_vec, ‖·‖_p (meaning L2) and θ_ang (the angle; the registry allows it on this page) all fit. Check-yourself 1 (3 − 3 + 0 = 0) is correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
