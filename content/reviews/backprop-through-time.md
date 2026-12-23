---
page: backprop-through-time
kind: concept
reviewed: 2026-12-24
reviewer: "independent Claude agent (fresh context: page, imports, rules and sources only)"
verdict: pass
status_after: stable
---

| # | Severity | Where | Finding | Resolution |
| --- | --- | --- | --- | --- |
| 1 | imprecise | "an additive path through time whose gradient does not shrink" | That holds for the original LSTM's constant error carousel. In the gated cells used today (LSTM with a forget gate, GRU), the gradient along the cell path is multiplied by the forget gate (or 1 − z) at each step, a value below 1, so it does shrink at every step. It shrinks slowly, and only when the gate learns to stay near 1. No cited source on this page covers gated cells. | Now "an additive path through time whose gradient is scaled by a learned gate rather than by the weights and the activation slope, so it can stay close to 1 over many steps". |
| 2 | imprecise | "Vanishing gradients need a different cell." | The cited Pascanu et al. (2013) also propose a soft regularization term for vanishing gradients in a plain RNN (stated in the abstract), so a different cell is not the only remedy the page's own source offers. | Bullet now "Vanishing gradients are harder", mentioning Pascanu et al.'s regularizer before the gated-cell fix; source note extended. |
| 3 | nit | "with the recurrent matrix a rotation scaled by 0.5" | `np.linalg.qr` with seed 0 gives a Q with determinant −1, so it is an orthogonal matrix that includes a reflection, not a rotation. Norms are preserved either way, so no number changes. | Now "a random orthogonal matrix" in prose, code and output. |
| 4 | nit | "Real networks add the slopes of their activations" | The slopes multiply into the per-step factor. They are not added, and "add" may be read literally. | Now "also multiply in the slopes". |
| 5 | nit | "Pascanu et al. (2013) proposed rescaling the gradient whenever its norm" | Accurate. The paper itself notes that Mikolov had used element-wise clipping earlier and that the two behave similarly in practice. | Now "proposed, after Mikolov's element-wise version, rescaling the gradient". |
| 6 | nit | "Truncated BPTT bounds the cost." | No cited source covers truncated BPTT (Pascanu et al. discuss only full BPTT). The claim is correct but unsourced. | Left as standard practice without a citation: no truncated-BPTT source was opened this round. |
| 7 | nit | sources: elman-1990 | Elman (1990) is listed in the frontmatter but cited nowhere in the text. | Elman (1990) is now cited where the recurrent network is introduced. |
| 8 | nit | "Why can't the network still learn from step 1" | The answer assumes the vanishing regime, but the question does not say so. With exploding or well-conditioned Jacobians, the long-range term does not vanish. | The question now adds "and its Jacobians shrink the gradient". |

Sources opened: pascanu-2013: arXiv abstract and PDF (Eq. 5 product of W_recᵀ diag(σ′); sufficient condition for vanishing; Algorithm 1 norm clipping; Mikolov's earlier element-wise clipping acknowledged; a soft regularizer proposed for vanishing gradients; truncated BPTT not discussed); bengio-1994: the DOI redirects to IEEE Xplore, which returned an empty page, so I could not open the paper itself. I read only a slide deck about the paper on an NYU course site (cs.nyu.edu/~yann/.../ayse_mkg_bengio_recurrent.pdf), which supports the general claim that gradients from earlier inputs shrink toward zero as dependencies lengthen. I checked nothing more specific against Bengio et al. elman-1990: the DOI redirect to Wiley failed. The page does not cite Elman in its text, so nothing depends on it.

Checks run: Python block with `python3 -I` from /tmp: all four output lines match the comments and the worked example (2.944 / 3.166 / 3.364; 3.51e-05, 1.20e-02, 2.75e-01; 2.39e-19, 6.84e-08, 2.83e-03; BPTT and finite difference both −0.213253). I verified that the indexing of `norms` gives |dL/dh_t| at the stated steps. GradThroughTime: `throughTime` is exactly ρ^k. The fig-note in dist (5.2×10⁻³ and 117 after 50 steps, 2.7×10⁻⁵ and 1.4×10⁴ after 100) matches a direct computation (0.9^50 = 5.15e-3, 1.1^50 = 117.4, 0.9^100 = 2.66e-5, 1.1^100 = 1.38e4). The caption is accurate for an orthogonal matrix times ρ. Equation checked symbol by symbol: for h_t = φ(W h_{t−1} + U x_t), ∂h_t/∂h_{t−1} = diag(φ′_t) W, so ∂L/∂h_k = W^T diag(φ′_{k+1}) ⋯ W^T diag(φ′_T) ∂L/∂h_T, with T − k factors. This is correct when the product is read with t increasing from left to right, and it agrees with Pascanu Eq. 5. Terms L, h_t, T, W, φ are consistent with notation.yaml. Check-yourself 1: 0.9^100 = 2.66e-5 ≈ 2.7 × 10⁻⁵, correct and also printed by the figure. I also ran det(Q) for the "rotation" (see finding 3). No quotation of 15+ words.

Fixes verified by the author: every changed number re-run in the page's code or the figure's code; new sources opened before citing.
