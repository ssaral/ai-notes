---
page: vectors-and-matrices
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "The 768 numbers that represent a word in GPT-2 small" (also "a word becomes a list of a few thousand numbers") | GPT-2 embeds tokens, not words: radford-2019 §2.2 uses byte-level BPE with a 50,257-token vocabulary, so a word can be several tokens, each with its own 768-number vector. The worked example itself correctly says "for each of its 50,257 tokens". The paper's name for this model is the 117M model; "GPT-2 small" is the common name, which is fine. | Now "The 768 numbers that represent a token in GPT-2 small", and "a token (a word or a piece of one) becomes a list of hundreds to thousands of numbers". |
| 2 | imprecise | "Shape errors are the most common bug. Most mistakes in model code" | This is a factual claim about how often bugs happen, with no source and no measurement. Nothing cited supports "most common" or "most mistakes". | Now "Shape errors are among the most common bugs". |
| 3 | nit | "The rule that relaxes the first condition is *broadcasting*" | The text explains broadcasting only for a vector added along the last axis, and cites Goodfellow §2.1, which covers only matrix + vector. The second Check-yourself, [4, 16, 8] + [16, 1], depends on the general rule: align the trailing axes, and each pair of sizes must be equal or one of them must be 1. The page never states that rule, so the reader cannot work out the answer from the page. | Added the general broadcasting rule, attributed to NumPy and PyTorch: align from the last axis; each pair of sizes equal or one of them 1. |
| 4 | nit | notation.yaml entry `A_mat, B_mat` | The registry lists A_mat as `introduced_in: matrix-multiplication`, but A first appears on this page, which matrix-multiplication requires. This is metadata only. | A_mat's introduced_in is now vectors-and-matrices. |

Sources opened: goodfellow-2016: chapter 2 (HTML) opened; §2.1 defines broadcasting only for matrix + vector (C_ij = A_ij + b_j, b copied to every row), which matches the page's use in spirit. radford-2019: PDF opened; Table 2 gives the smallest model as 117M parameters, 12 layers, d_model 768; the vocabulary is 50,257; the input is byte-level BPE, so a word may span several tokens. mml-book-2020: PDF opened (chapters 2 to 4 read in parts); nothing on this page depends on it beyond standard definitions.

Checks run: Python block run with `python3 -I` from /tmp: every printed line matches the comments (u (3,), A (2, 3), A[1, 2] = 5.0; y[3, 15] = 0..7; 38,597,376 numbers, 147.2 MiB / 73.6 MiB; 134,217,728 numbers, 0.5 GiB; broadcast shape (4, 16, 8)). Every number in the prose (768, 50,257, 38,597,376, 147.2, 73.6, 134,217,728, 0.5 GiB) is produced by the code or is a published GPT-2 size. TensorShapes figure read: its labels ([d], [T, d], [B, T, d], d = 6, T = 4, B = 3) match the caption; kind "sketch" is right. Eq terms: u_vec and A_mat fit their registry meanings. Check-yourself answers both correct.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
