---
page: matrix-multiplication
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | error | "and the output is the score matrix times $V$" | The sentence just before defines the scores as QKᵀ, so this says the output is QKᵀV. The output is softmax(QKᵀ/√d_k)V (Vaswani et al. 2017, eq. 1): the scores are scaled and turned into weights by a softmax before they multiply the values. | Now "Scores are 𝐐𝐊ᵀ; after scaling and a softmax, the resulting weight matrix multiplies 𝐕". |
| 2 | misleading | "it is where nearly all of a model's computing time goes" | This is true of FLOPs, not of time. The page this sentence links to, gpu-memory-and-bandwidth, says training spends most FLOPs in matmuls but the rest (additions, normalizations, softmaxes, which are memory-bound) can take a share of time far larger than its share of FLOPs. | Now "nearly all of a model's arithmetic". |
| 3 | imprecise | "Scores are $QK^{\top}$ … times $V$" | Notation: CLAUDE.md rule 5 and notation.yaml (𝐐, 𝐊, 𝐕) require bold queries, keys and values, because plain V is the vocabulary size. | Queries, keys and values are now bold. |
| 4 | imprecise | "a 3 × 3 result whose entry (2, 0) is 5" | The worked example counts indices from 0 (NumPy), while the equation, the notation entry (row i, column j) and the figure caption ("Entry (2, 2) … row 2 of A") count from 1. In the page's own convention this entry is (3, 1). A reader comparing the figure with the example will mix them up. | Now "entry in row 3, column 1 (C[2, 0] in zero-based code)". |
| 5 | imprecise | "Three facts follow from the formula (Goodfellow et al., 2016, chapter 2)" | Chapter 2 §2.2 supports the shape rule and non-commutativity, but it never counts operations, so the 2mnp cost is attributed to a source that does not contain it. Kaplan et al. (2020) §2.1 does give the factor 2 from multiply-accumulate. | Goodfellow is now cited for the shape rule only; the factor 2 is attributed to Kaplan et al. (2020). |
| 6 | nit | "which is why GPUs are built around it" | GPUs were built for graphics. Their matrix units (tensor cores) are built around matmul. | Now "modern accelerators devote most of their arithmetic units to it". |
| 7 | nit | "the rule that training costs about $6N$ operations per token" | In Kaplan et al., N is the non-embedding parameter count, and the 6N rule drops the 2·n_layer·n_ctx·d attention-context term. The linked page may say this already, but "N parameters" here reads as all parameters. | Now "for N non-embedding parameters, ignoring attention over the context". |

Sources opened: goodfellow-2016: chapter 2 (HTML) opened. §2.2 gives the shape rule (A m×n, B n×p, C m×p), eq. 2.5 (C_ij = Σ_k A_ik B_kj), says the product is not commutative, and defines the Hadamard product. It does **not** discuss the number of operations. kaplan-2020: arXiv PDF opened. §2.1 gives C_forward ≈ 2N + 2·n_layer·n_ctx·d_model, with the factor 2 from multiply-accumulate. The backward pass costs about twice the forward pass, so C ≈ 6N per training token, where N is the non-embedding parameter count. vaswani-2017 (cited through the linked attention page): Attention(Q,K,V) = softmax(QKᵀ/√d_k)V. mml-book-2020: opened in parts; nothing here depends on it.

Checks run: Python block run with `python3 -I`: outputs match the comments. C = [[4,2,1],[1,1,0],[5,−1,3]], C[2,0] = 5, shapes (3,3) and (2,2), 68.7 GFLOPs and 16.8M parameters, batched = row by row True, Check-yourself (32, 3072) and 151M. By hand, 2·32·768·3072 = 150,994,944, which agrees. MatmulSketch read: it highlights row index 1 of A and column index 1 of B (row 2 and column 2 counting from 1). Its text (C₂₂ = A₂₁B₁₂ + … + A₂₄B₄₂, 4 multiplications and 3 additions, inner sizes 4 and 4) matches the caption. Eq: (AB)_ij = Σ_k A_ik B_kj is correct; the A_mat and B_mat shapes [m,n] and [n,p] match the registry.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
