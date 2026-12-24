---
page: tensors-and-batching
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass after fixes
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | misleading | "one of shape $[B, 1]$ would broadcast without complaint, to a different result" | Adding a [B, 1] array to [B, d_out] adds value i to every entry of row i. When a per-example quantity has to be added to each row, that is the intended result, and reshaping [B] to [B, 1] is the standard fix. So the sentence teaches that the correct shape is the bug. The classic silent bug is a [B] array combined with a [B, 1] array (for example y − ŷ in a loss), which broadcasts to [B, B]. Also, the [B] + [B, d_out] case fails only because B ≠ d_out here (4 vs 2). With B = d_out it would broadcast silently, adding along the wrong axis. | Fixed: the silent bug is now [B] minus [B, 1] giving [B, B], shown in the Minimal code; the [B] + [B, d_out] case is explained as failing only because B ≠ d_out. |
| 2 | imprecise | "line them up from the right and repeat any axis of length 1" | The cited source does not support this. Goodfellow et al. (ch. 2) define broadcasting only as copying a vector b onto every row of a matrix. The right-aligned, length-1 rule is NumPy's (and PyTorch's) general rule, and no cited source states it. | Fixed: Goodfellow cited only for adding a vector to every row; the general rule described as what array libraries do. |
| 3 | imprecise | "independently of the others, and comes out as one row" | Batch normalization (which has its own page here) normalizes each unit over the examples of the batch during training. With it, an example's output depends on the other rows, and "the maths per example does not change" (Why it exists) fails. The caption's claim about one linear layer is fine. | Fixed: batch normalization in training named as the exception. |
| 4 | imprecise | "attention is the one operation that mixes positions" | This holds only inside a transformer. Recurrent layers, 1-D convolutions and state-space layers also mix positions of a [B, T, d] tensor, and the site has pages on several of them. | Fixed: "in a transformer, attention is the one operation". |
| 5 | imprecise | "With a mean, the gradient's size does not grow with $B$" | The reasoning holds for SGD, where the step is η times the gradient. For Adam, the default for most of the models the site covers, the update m̂/(√v̂ + ε) is unchanged (up to ε) when every gradient is multiplied by a constant. So a summed loss would barely change Adam's step size. | Fixed: question says plain SGD; answer adds Adam's scale invariance. |
| 6 | nit | "$[B, C, H, W]$ in PyTorch's convention" | Notation clashes (CLAUDE.md rule 5): C is training compute, H the Hessian and W the weight matrix in notation.yaml. Z (the output in the Eq) is registered as the softmax normalizer for z-loss. None of these is a coloured term, but they reuse registered letters with other meanings. | Fixed: image layout in words; output named Z_batch. |
| 7 | nit | "how many weights does the layer have?" | The question asks for weights. The answer counts parameters, biases included (1,050,624), and does not write out the product 2,048 × 512 = 1,048,576, which CLAUDE.md's exemption for Check-yourself answers requires. | Fixed: asks for parameters and writes out 2,048 × 512 = 1,048,576. |
| 8 | nit | "in PyTorch's convention, batch by channels by height by width" | A claim about PyTorch with no PyTorch source in the frontmatter (sources: goodfellow-2016 only). | Fixed: the PyTorch attribution was removed ("a common layout"). |

Sources opened: goodfellow-2016: chapter 2 (linear algebra) HTML opened; checked the definition of a tensor and of broadcasting (the book defines broadcasting only as adding a vector b to each row of a matrix, C_ij = A_ij + b_j, "implicit copying of b"; it gives no general right-alignment rule).

Checks run: Python block with `python3 -I` from /tmp: all nine output lines match the comments ((4, 3) (3, 2) (2,) (4, 2); True; (4, 5, 2); (4, 2); the broadcast error; (4,) 5.842; 1 2 / 32 64 / 512 1024). Prose numbers (2, 64 and 1,024 operations per weight) match the code. BatchShapes.astro read: hand-built SVG, labels X [4, 3], Wᵀ [3, 2], b [2], Z [4, 2], computed from B, d_in and d_out, and the highlighted row 3 maps to row 3. This matches the caption. Check-yourself 1 arithmetic recomputed: 2,048 × 512 + 2,048 = 1,050,624 (correct). Eq terms checked against notation.yaml: X_batch, W and b exist with compatible meanings.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
